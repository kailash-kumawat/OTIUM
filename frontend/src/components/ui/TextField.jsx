export default function TextField({ id, label, ...inputProps }) {
  return (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      <input id={id} {...inputProps} />
    </div>
  );
}
