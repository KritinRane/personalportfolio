import type { Metadata } from "next";
import Guestbook from "@/components/Guestbook";
export const metadata: Metadata = { title: "Guestbook" };
export default function GuestbookPage() { return <main className="inner-page guestbook-page"><Guestbook/></main>; }
