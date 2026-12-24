"use client";
import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Вопросы и ответы. Матовое стекло здесь ненастоящее: под строками лежит заранее размытая копия кристалла (a-soft.webp).
 * Живое стекло пересчитывало фон на каждом кадре прокрутки и роняло телефоны до нескольких кадров в секунду.
 */
export default function Faq({ items }: { items: string[][] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, section = el.closest("section")!, img = section.querySelector("img")!;
    // Совмещаем копию с кристаллом. Нужно только при смене размеров, не при прокрутке.
    const align = () => {
      const a = img.getBoundingClientRect(), b = el.getBoundingClientRect();
      el.style.backgroundSize = `${a.width}px ${a.height}px`;
      el.style.backgroundPosition = `${a.left - b.left}px ${a.top - b.top}px`;
    };
    const watch = new ResizeObserver(align);
    watch.observe(section);
    watch.observe(img);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="answers" ref={box}>
      {items.map(([q, a]) => (
        <details key={q} name="faq">
          <summary><h3>{q}</h3><ChevronDown size={20} strokeWidth={2} aria-hidden="true" /></summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
