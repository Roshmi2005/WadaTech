/** Loading, error and empty states for notice and event lists. */
const PostsStatus = ({ feed, empty, emptyText, children }) => {
  if (feed.loading) return <p className="posts-status">Loading...</p>;
  if (feed.error)
    return (
      <div className="posts-status" role="alert">
        <p className="service-error">{feed.error}</p>
        <button type="button" className="btn-secondary" onClick={feed.retry}>
          Try again
        </button>
      </div>
    );
  if (empty) return <p className="posts-status">{emptyText}</p>;
  return children;
};

export default PostsStatus;
