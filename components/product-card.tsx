import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import type { Product } from "@/lib/catalog";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link className="product-card" href={`/products/${product.slug}`}>
      <div className="product-card-image">
        <Image src={product.image} alt={product.imageAlt} fill sizes="(max-width: 680px) 42vw, (max-width: 900px) 30vw, 360px" />
        <span className="product-tag">{product.tag}</span>
      </div>
      <div className="product-card-body">
        <span className="product-eyebrow">{product.eyebrow}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-card-bottom">
          <span>ثبت درخواست و استعلام</span>
          <ArrowUpLeft aria-hidden="true" />
        </div>
      </div>
    </Link>
  );
}
