// accessibility.md §1: each element breaks one semantics rule (the marquee, §5)
export function Semantics() {
  return (
    <section>
      <div role="datepicker">Date</div>
      <input aria-labeledby="name-label" />
      <span aria-hidden="yes">Hidden</span>
      <meta charSet="utf-8" aria-hidden="true" />
      <span role="checkbox">Accept</span>
      <ul aria-checked="true">
        <li>One</li>
      </ul>
      <button role="button">Save</button>
      <button role="heading">Title</button>
      <li role="button">Item</li>
      <h2 />
      <td scope="row">Cell</td>
      <marquee>News</marquee>
    </section>
  );
}
