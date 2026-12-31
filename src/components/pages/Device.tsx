// A laptop and a phone, each one picture, with a screenshot laid onto its screen.
import laptop from "@/assets/devices/laptop.webp";
import phone from "@/assets/devices/phone.webp";

interface Shown {
  src: string;
  alt: string;
  /** Nearly black, so it is shown brighter. */
  dim?: boolean;
  /** At the top of the page, so it is needed at once. */
  first?: boolean;
}
const soon = (first?: boolean) => ({ alt: "", decoding: "async", loading: first ? "eager" : "lazy" }) as const;

export const Laptop = ({ src, alt, dim, first, name, address }: Shown & { name: string; address: string }) => (
  <div className="pp-laptop" role="img" aria-label={alt}>
    <img src={laptop} width={1800} height={1152} {...soon(first)} />
    <div className={dim ? "pp-glass is-dim" : "pp-glass"}>
      <p>
        <i />
        <i />
        <i />
        <b>{name}</b>
      </p>
      <p>
        <span>{address}</span>
      </p>
      <img src={src} width={1600} height={856} {...soon(first)} />
    </div>
  </div>
);

export const Phone = ({ src, alt, dim, first }: Shown) => (
  <div className="pp-phone" role="img" aria-label={alt}>
    <img src={phone} width={614} height={1258} {...soon(first)} />
    <div className={dim ? "pp-glass is-dim" : "pp-glass"}>
      <p>
        <b>9:41</b>
        <i />
      </p>
      <img src={src} width={520} height={1067} {...soon(first)} />
    </div>
  </div>
);
