export function detectScreenshotKind(file: File): Promise<'mobile' | 'web'> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const kind = img.naturalHeight >= img.naturalWidth ? 'mobile' : 'web';
      URL.revokeObjectURL(objectUrl);
      resolve(kind);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve('mobile');
    };
    img.src = objectUrl;
  });
}

export function stripSpeechTags(text: string): string {
  return text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}
