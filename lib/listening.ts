type ListeningPick = {
  kind: "song" | "podcast";
  title: string;
  creator: string;
  image: string;
  url: string;
};

// Selected by Kritin. Update these details and covers when changing a pick.
export const listeningPicks: ListeningPick[] = [
  {
    kind: "song",
    title: "Sweet Home",
    creator: "Don Toliver",
    image: "/listening/sweet-home.jpg",
    url: "https://open.spotify.com/track/5xEDRg4tI8ixoAvbrupsEg",
  },
  {
    kind: "podcast",
    title: "Access the Sublime & Live Your Best Life",
    creator: "Huberman Lab · Robert Greene",
    image: "/listening/huberman-lab.jpg",
    url: "https://open.spotify.com/episode/2aUhzkwxi8hQt72b2kxdXS",
  },
];
