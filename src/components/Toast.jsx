export default function Toast({ message, visible }) {
  return (
    <div className={visible ? "toast show" : "toast"} id="toast">
      {message}
    </div>
  );
}
