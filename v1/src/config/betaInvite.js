/**
 * The switch for the "There's a new Madgrades, try the beta" seam under the
 * site header (containers/BetaPreviewSeam.jsx), which links each page to the
 * same page on beta.madgrades.com.
 *
 * Off until the v2 About page is ready. To turn the invite on, change false
 * to true below and merge to main; the prod workflow redeploys v1 to Surge.
 * While it is false the seam is left out of the bundle entirely.
 */
const BETA_INVITE_ENABLED = false;

export default BETA_INVITE_ENABLED;
