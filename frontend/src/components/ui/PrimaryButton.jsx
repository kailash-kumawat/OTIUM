export default function PrimaryButton({ className = "", ...props }) {
  return <button className={`primary-button ${className}`.trim()} {...props} />;
}
