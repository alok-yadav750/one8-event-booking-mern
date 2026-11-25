// Shows text where **word** is bold and a new line becomes <br> (safe: no raw HTML is used)
export default function DetailText({ text = "" }) {
  return text.split("\n").map((line, i) => (
    <span key={i}>
      {i > 0 && <br />}
      {line.split("**").map((part, j) => (j % 2 === 1 ? <b key={j}>{part}</b> : part))}
    </span>
  ));
}
