import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { callBardiaEdge } from "@/lib/supabase/edge";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: { orderIds?: unknown };
  try { body = await request.json() as { orderIds?: unknown }; }
  catch { return NextResponse.json({ orders: [] }); }
  const ids = Array.isArray(body.orderIds) ? body.orderIds.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)).slice(0, 10) : [];
  const cookieStore = await cookies();
  const orders = ids.flatMap((id) => {
    const accessToken = cookieStore.get(`bardia_order_${id}`)?.value;
    return accessToken ? [{ id, accessToken }] : [];
  });
  if (!orders.length) return NextResponse.json({ orders: [] });
  const edge = await callBardiaEdge("orders-mine", { orders }, request.headers.get("origin"));
  if (!edge.ok) return NextResponse.json({ orders: [] }, { status: edge.status });
  return NextResponse.json({ orders: Array.isArray(edge.data.orders) ? edge.data.orders : [] });
}
