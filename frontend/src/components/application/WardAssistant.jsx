import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineChevronRight,
  HiOutlinePaperAirplane,
  HiOutlineXMark,
} from "react-icons/hi2";
import services, { findService } from "../../data/Services";
import { askAssistant } from "../../api/assistant";
import { currentUser } from "../../utils/routes";

const serviceOptions = services.filter((s) => s.applicationType);

const suggestions = [
  "How do I apply?",
  "What documents do I need?",
  "What is the fee?",
];

const errorMessage = (error) => {
  const status = error.response?.status;
  if (status === 429) return "Too many questions. Please wait a minute and try again.";
  if (status === 503) return "The ward assistant is unavailable right now. Please try again later.";
  if (status === 401) return "Please log in again to ask a question.";
  return error.response?.data?.message || "Could not get an answer. Please try again.";
};

const serviceFromPath = (pathname) => {
  const slug = pathname.split("/").filter(Boolean)[0];
  return findService(slug)?.applicationType || "";
};

const sourceLabel = (source) =>
  source
    .replace(/^general\//, "")
    .replace(/\.md$/i, "")
    .replace(/[-_]/g, " ");

const WardAssistant = () => {
  const location = useLocation();
  const user = currentUser();
  const panelId = useId();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [service, setService] = useState(() => serviceFromPath(location.pathname));
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const serviceTitle =
    serviceOptions.find((item) => item.applicationType === service)?.title || "";

  useEffect(() => {
    const fromPath = serviceFromPath(location.pathname);
    if (fromPath) setService(fromPath);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    if (user) inputRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, user]);

  useEffect(() => {
    if (!open || (messages.length === 0 && !loading)) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [question, open]);

  const send = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || !service || loading) return;
    setError("");
    setLoading(true);
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    try {
      const result = await askAssistant({ question: trimmed, service });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: result.answer, sources: result.sources || [] },
      ]);
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setQuestion(trimmed);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    send(question);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(question);
    }
  };

  return (
    <div className={`ward-assistant no-print${open ? " is-open" : ""}`}>
      {open && (
        <button
          type="button"
          className="ward-assistant-scrim"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setOpen(false)}
        />
      )}

      {open && (
        <section
          id={panelId}
          className="ward-assistant-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${panelId}-title`}
        >
          <header className="ward-assistant-head">
            <div className="ward-assistant-brand">
              <span className="ward-assistant-avatar" aria-hidden="true">
                <HiOutlineChatBubbleLeftRight />
              </span>
              <div>
                <h2 id={`${panelId}-title`}>Ward Assistant</h2>
                <p>{serviceTitle || "Documents, fees, and how to apply"}</p>
              </div>
            </div>
            <button
              type="button"
              className="ward-assistant-icon-btn"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
            >
              <HiOutlineXMark />
            </button>
          </header>

          {!user ? (
            <div className="ward-assistant-empty">
              <span className="ward-assistant-avatar large" aria-hidden="true">
                <HiOutlineChatBubbleLeftRight />
              </span>
              <h3>Ask about a ward service</h3>
              <p>Log in to get answers about documents, fees, and how to apply.</p>
              <Link to="/login" state={{ from: location.pathname }} className="btn-primary">
                Log in to ask
              </Link>
            </div>
          ) : (
            <>
              <div className="ward-assistant-toolbar">
                <label htmlFor={`${panelId}-service`}>Service</label>
                <div className="ward-assistant-select">
                  <select
                    id={`${panelId}-service`}
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                  >
                    <option value="">Choose a service</option>
                    {serviceOptions.map((s) => (
                      <option key={s.applicationType} value={s.applicationType}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="ward-assistant-body" ref={listRef} aria-live="polite">
                {messages.length === 0 && !loading && (
                  <div className="ward-assistant-welcome">
                    <h3>How can I help?</h3>
                    <p>
                      {serviceTitle
                        ? `Ask about ${serviceTitle}, in English or Nepali.`
                        : "Choose a service, then ask a question."}
                    </p>
                    <div className="ward-assistant-suggest">
                      {suggestions.map((text) => (
                        <button
                          key={text}
                          type="button"
                          disabled={!service || loading}
                          onClick={() => send(text)}
                        >
                          <span>{text}</span>
                          <HiOutlineChevronRight aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg, index) => (
                  <article
                    key={`${msg.role}-${index}`}
                    className={`ward-assistant-msg ward-assistant-${msg.role}`}
                  >
                    <p>{msg.text}</p>
                    {msg.sources?.length > 0 && (
                      <ul className="ward-assistant-sources" aria-label="Sources">
                        {msg.sources.map((source) => (
                          <li key={source}>{sourceLabel(source)}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}

                {loading && (
                  <div className="ward-assistant-msg ward-assistant-assistant" aria-label="Assistant is typing">
                    <span className="ward-assistant-typing">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                )}
              </div>

              {error && (
                <p className="ward-assistant-error" role="alert">
                  {error}
                </p>
              )}

              <form className="ward-assistant-form" onSubmit={onSubmit}>
                <label className="sr-only" htmlFor={`${panelId}-question`}>
                  Question
                </label>
                <textarea
                  id={`${panelId}-question`}
                  ref={inputRef}
                  rows={1}
                  maxLength={500}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder={service ? "Ask a question…" : "Choose a service first"}
                  disabled={!service || loading}
                />
                <button
                  type="submit"
                  className="ward-assistant-send"
                  disabled={loading || !question.trim() || !service}
                  aria-label="Send question"
                >
                  <HiOutlinePaperAirplane />
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {!open && (
        <button
          type="button"
          className="ward-assistant-toggle"
          aria-expanded="false"
          aria-controls={panelId}
          aria-label="Open Ward Assistant"
          onClick={() => setOpen(true)}
        >
          <HiOutlineChatBubbleLeftRight />
          <span>Ask</span>
        </button>
      )}
    </div>
  );
};

export default WardAssistant;
