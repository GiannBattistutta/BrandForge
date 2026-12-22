import { notFound } from "next/navigation";
import { simulated } from "@/server/pay";
import { Teste } from "./Teste";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pagamento de teste", robots: { index: false } };
export default function Page() { if (!simulated()) notFound(); return <Teste />; }
