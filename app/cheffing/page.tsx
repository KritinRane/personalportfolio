import type { Metadata } from "next";
import Image from "next/image";
import { dishes } from "@/lib/food";

export const metadata: Metadata = {
  title: "Cheffing",
  description: "Food made by Kritin Rane.",
};

export default function Cheffing() {
  return (
    <main className="inner-page cheffing-page">
      <div className="page-heading"><h1>Cheffing</h1></div>
      {dishes.length ? (
        <div className="food-gallery">
          {dishes.map(dish => (
            <figure className="food-entry" key={dish.id}>
              <a className="food-photo" href={dish.image} target="_blank" rel="noreferrer" aria-label={`View full photo of ${dish.name}`}>
                <Image src={dish.image} alt={dish.alt} fill sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 480px" />
              </a>
              <figcaption>
                <h2>{dish.name}</h2>
                {dish.date && <time dateTime={dish.date}>{new Date(`${dish.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</time>}
                {dish.note && <p>{dish.note}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : <p className="food-empty">Food photos coming soon.</p>}
    </main>
  );
}
