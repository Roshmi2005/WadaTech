import { Link } from "react-router-dom";
import "../../styles/notices.css";
import usePosts, { formatPostDate } from "../../utils/usePosts";
import PostsStatus from "./PostsStatus";

const NoticesView = ({ feed, limit }) => {
  const notices = feed.posts.filter((p) => p.type === "notice");
  const shown = limit ? notices.slice(0, limit) : notices;

  return (
    <section className="notices-section">
      <p className="notices-eyebrow">STAY UPDATED</p>
      <h2 className="notices-heading">Notices</h2>

      <PostsStatus feed={feed} empty={!notices.length} emptyText="No notices have been published yet.">
        <div className="notices-grid">
          {shown.map((notice) => (
            <article className="notice-card" key={notice._id}>
              <h3>{notice.title}</h3>
              <p className="post-meta">{formatPostDate(notice.date)}</p>
              {notice.description && <p className="post-body">{notice.description}</p>}
            </article>
          ))}
        </div>
        {shown.length < notices.length && (
          <p className="posts-status">
            <Link to="/citizen/notices" className="text-link">
              View all {notices.length} notices &rarr;
            </Link>
          </p>
        )}
      </PostsStatus>
    </section>
  );
};

const NoticesPage = () => <NoticesView feed={usePosts("notice")} />;

const Notices = ({ feed, limit }) => (feed ? <NoticesView feed={feed} limit={limit} /> : <NoticesPage />);

export default Notices;
