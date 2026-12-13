// Which photo addresses the dashboard accepts. Shared by the forms and their save actions.

/** A photo that ships with the site or was uploaded (/photos/…, /uploads/…), or a full https:// link. */
export function isPhotoUrl(value: string): boolean {
  return /^\/(photos|uploads)\/[\w.-]+$/.test(value) || /^https:\/\/[^\s"'<>]+$/.test(value);
}

export const PHOTO_URL_MESSAGE = "Upload a photo, or paste a full https:// image link.";
