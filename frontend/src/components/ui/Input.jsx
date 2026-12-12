/** Labelled form field. Pass `as="select"` or `as="textarea"` for other controls. */
export default function Input({ label, as = "input", children, className = "", span, ...props }) {
  const Tag = as;
  const cls = { input: "form-input", select: "form-select", textarea: "form-textarea" }[as];
  return (
    <div className={`form-group ${className}`} style={span ? { gridColumn: `span ${span}` } : undefined}>
      {label && <label className="form-label">{label}</label>}
      <Tag className={cls} {...props}>{children}</Tag>
    </div>
  );
}
