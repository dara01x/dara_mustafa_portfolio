import pictures from "./pictures.json";

/**
 * The address and size of a picture from the public folder. Large ones have a small copy in public/small, listed in
 * pictures.json as [address, width, height]. A picture that is not listed there simply loads as it is.
 */
export const pic = (path: string): { src: string; width?: number; height?: number } => {
  const known = (pictures as Record<string, (string | number)[]>)[path];
  if (!known) return { src: path };
  const [src, width, height] = known as [string, number, number];
  return { src, width, height };
};
