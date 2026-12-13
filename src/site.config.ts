// Site-wide settings. Edit this file only; the pages read from it.
//
// TEMPLATE VALUES: the two settings marked TEMPLATE need a real value
// before this becomes the official site. Until then, the pages work,
// but nothing is sent anywhere.

export const siteConfig = {
  name: 'Physicamind',
  tagline: 'Build Superintelligence to Accelerate Computing',

  // TEMPLATE: the public contact address for the Contact page.
  // Replace with the real mailbox on the physicamind-ai4s domain.
  contactEmail: 'contact@example.com',

  // TEMPLATE: the endpoint that receives the "Join Us" CV form.
  // A static host cannot receive files, so the form needs an outside
  // form service that accepts multipart/form-data POST requests with
  // file uploads (fields sent: name, email, cv).
  // Empty string = template mode: the form checks the input, then tells
  // the visitor that online applications are not open yet. Nothing is sent.
  careersFormAction: '',

  // Keep false while the site is on a temporary GitHub Pages address,
  // so search engines do not index the temporary URL.
  // Set true when the site moves to its official domain.
  allowIndexing: false,
};
