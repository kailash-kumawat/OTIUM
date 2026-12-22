export default function AuthFeedback({ error, success }) {
  return (
    <>
      {error && (
        <p className="form-message error-message" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="form-message success-message" role="status">
          {success}
        </p>
      )}
    </>
  );
}
