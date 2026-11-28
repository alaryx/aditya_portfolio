/** Client-safe Cloudinary delivery helper (no secrets, no Node APIs). */
export function optimisedImageUrl(secureUrl: string, width?: number) {
  if (!secureUrl.includes("/image/upload/")) return secureUrl;
  const t = ["f_auto", "q_auto", width ? `w_${width}` : null, "c_limit"].filter(Boolean).join(",");
  return secureUrl.replace("/image/upload/", `/image/upload/${t}/`);
}
