import sharp from "sharp";

await sharp("public/og-newswindon.svg")
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile("public/og-newswindon.png");

console.log("Generated public/og-newswindon.png");
