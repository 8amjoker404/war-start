export default function Loader({ cancel, retry, compact = false }) {
  return (
    <div className={"war-loader" + (compact ? " compact" : "")}>
      <div className="war-mark" role="status" aria-label="Loading War Start">
        WAR <b>START</b>
      </div>
      {retry ? (
        <div className="war-error" role="alert">
          Something went wrong. <button onClick={retry}>Retry</button>
        </div>
      ) : (
        <div className="war-track" aria-hidden="true" />
      )}
      {cancel && (
        <button className="war-cancel" onClick={cancel}>
          Cancel
        </button>
      )}
    </div>
  );
}
