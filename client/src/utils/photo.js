// Shrinks a camera photo in the browser so uploads stay small and fast.
export const compressPhoto = async (file, size = 900) => {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = picture.width * scale;
  canvas.height = picture.height * scale;
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
};
