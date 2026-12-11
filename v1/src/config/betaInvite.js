/**
 * The switch for the "There's a new Madgrades. Try the new Madgrades" seam
 * under the header (containers/BetaPreviewSeam.jsx), which opts the visitor in
 * to the new variant on the same page (`?variant=new`, utils/rolloutChoice.js).
 *
 * On. To turn the invite off, change true to false below and merge to main;
 * the prod workflow redeploys v1 to Surge. While it is false the seam is
 * left out of the bundle entirely.
 */
const BETA_INVITE_ENABLED = true;

export default BETA_INVITE_ENABLED;
