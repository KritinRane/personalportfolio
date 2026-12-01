import Image from "next/image";
import { listeningPicks } from "@/lib/listening";

export default function ListeningShelf() {
  return (
    <section className="listening-shelf" aria-labelledby="listening-heading">
      <h2 id="listening-heading">currently listening</h2>
      <div className="listening-picks">
        {listeningPicks.map(pick => (
          <article className="listening-pick" key={pick.kind}>
            <p className="listening-kind">{pick.kind}</p>
            <a className="listening-link" href={pick.url} target="_blank" rel="noreferrer">
              <Image src={pick.image} alt="" width={72} height={72} className="listening-cover" />
              <div className="listening-info">
                <h3>{pick.title}</h3>
                <p>{pick.creator}</p>
                <span className="listening-action">listen on Spotify <span aria-hidden="true">↗</span></span>
              </div>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
