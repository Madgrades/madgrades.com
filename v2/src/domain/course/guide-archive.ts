/**
 * Madgrades' archived copies of the Guide's catalog PDFs. They're 12 to 70 MB,
 * so madgrades-pdf-archive keeps each as an asset of its `archive-assets`
 * release, named by its sha256, rather than in git, and the API cites one by
 * its asset URL. The site opens one inline through its own
 * `/sources/guide/<sha256>.pdf`, which serves only the assets listed here.
 */
export const GUIDE_ASSETS_URL =
  "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/";

/**
 * Each archived Guide PDF's sha256, with the file name it's served as. From
 * every `catalog/<edition>/files.tsv` in madgrades-pdf-archive (its `asset`
 * column); a new edition's PDFs are added here when the archive adds them.
 */
export const guideAssets: ReadonlyMap<string, string> = new Map([
  [
    "fe50f3db2fd22dcb2a0f6aef88b89010a41926a3b7e0563dc014acdd67237692",
    "2017-18-fall-2017-06-23-courses.pdf",
  ],
  [
    "678bd52898ea94e6803d47658d074c8088656ceffc31c77ec2462235e0dee53c",
    "2017-18-fall-courses.pdf",
  ],
  [
    "8623d90d53573c7b7042a68a6a75f661070fcd119b775dc47c07e1073e993ae5",
    "2017-18-fall-undergrad.pdf",
  ],
  [
    "e88d787f5f5c58dba3be1ffcf9573bdb45790e47ad1cc81fcf24d454e6375473",
    "2017-18-spring-courses.pdf",
  ],
  [
    "44c8b28e4686072046ddb8713122cd9038be785b59ce7e3c0bd7acd14c86efc0",
    "2017-18-spring-undergrad.pdf",
  ],
  [
    "f8ecafeb5facf2c4209109dd398cf5278229eb53c9e378b75830089058b69493",
    "2018-19-fall-courses.pdf",
  ],
  [
    "558a65c93e103318f7fd8f443d3c48fcaebb8cf2ffe06cb21a864765a67d9143",
    "2018-19-fall-undergrad.pdf",
  ],
  [
    "c59a880ba51b19f4e0e7ec01cfe2a5d3c94b812a0a36bc6018312ccca1f4e86f",
    "2018-19-spring-courses.pdf",
  ],
  [
    "72d1f0d77923a63754b159fdd5eba389de5a9deb466ae09857830fa8cf359808",
    "2018-19-spring-undergrad.pdf",
  ],
  [
    "7957bd3c4d43338efb3dd54479f7a1e62eea23aa135cf532ba381c20fa285819",
    "2019-20-fall-courses.pdf",
  ],
  [
    "eb13df71a8dea47a912a27d8ebb3deaddf2fc21c2c2be882d89f6d4d33867660",
    "2019-20-fall-undergrad.pdf",
  ],
  [
    "b9bb96a6ab308250ea2e00e03ade0fa47c29bba5a91fa348831298cb3c293371",
    "2019-20-spring-courses.pdf",
  ],
  [
    "d6c0ed962890d5f68643ea9271bc1ade7f88ffa4fbf36472a117e5ea061bb65c",
    "2019-20-spring-undergrad.pdf",
  ],
  [
    "ea106b7747e8f9795d642c31410448e9a0e58e4f59d498973d459da04ad65423",
    "2020-21-fall-courses.pdf",
  ],
  [
    "0d9b0315ccd417b7e81f2275c0b3ffd86127c903e22bdcdc7410b38c8d12f97a",
    "2020-21-fall-undergrad.pdf",
  ],
  [
    "073b5ec45e5011bf420a1dc50438674ab5adc04c3f444a4c336ee41fd558e8ef",
    "2020-21-spring-courses.pdf",
  ],
  [
    "6878ba557231ffd0cc147bf65cfe28509b24df960212c33cd511147d8215a0e9",
    "2020-21-spring-undergrad.pdf",
  ],
  [
    "1d5382857f0334a88c72651dd7ab0f5ddc88e32073f498fff6c6998a7e670505",
    "2021-22-fall-courses.pdf",
  ],
  [
    "6af4a84dce37515fc739b09c60eb042d8dedb9eb6d36f0753272008a434cfad9",
    "2021-22-fall-undergrad.pdf",
  ],
  [
    "bf484fefdf3195259c8803053e198143d0742e814d97d2120c29c537c992b052",
    "2021-22-spring-courses.pdf",
  ],
  [
    "cefd3c8cf6aa878ae9daa8a51ef2d74be516103b6502221ee5e1659b265e9035",
    "2021-22-spring-undergrad.pdf",
  ],
  [
    "e61cfd3e110fdeedf90c6b6f645e74a039d9015679e46a73d1d30648078ec2bd",
    "2022-23-fall-courses.pdf",
  ],
  [
    "f7e0c494702cbee4b117c1da44e577bc791c60ada78766ef9819a03ea69ec328",
    "2022-23-fall-undergrad.pdf",
  ],
  [
    "2813d7f8a7e7c60b570495637c48c51eb4734f8d0854db33297168b24e3c77f3",
    "2022-23-spring-courses.pdf",
  ],
  [
    "6ef37389347f1fb1edc295010eab657a5c56880dcd7373215de87fc57e7d6c6d",
    "2022-23-spring-undergrad.pdf",
  ],
  [
    "e26e28b957f828a1111582c1913895fcf64ae0ab6740b9fb454f247337054b9e",
    "2023-24-fall-courses.pdf",
  ],
  [
    "60a49d3c8d9bd813270f91b01ac97875323aaa3cc61b7a064bfdf6c71fc16f48",
    "2023-24-fall-undergrad.pdf",
  ],
  [
    "8613f048cd09aae9f583fef2e89c91935f03be9810d84c63a7b8a2ada912a6fe",
    "2023-24-spring-courses.pdf",
  ],
  [
    "7d883792902036d9f26cf4de71f87b13f38fc8b48b2fc241df67c0d9031d73e4",
    "2023-24-spring-undergrad.pdf",
  ],
  [
    "520218096ed7844b2f45792f8680bad76c1576aeda26455bad5c9fc923a7a57f",
    "2024-25-fall-courses.pdf",
  ],
  [
    "a2907678b00df86a7736ae52e137639706a4718f0f2470a8d219f26b4f518754",
    "2024-25-fall-undergrad.pdf",
  ],
  [
    "dde2ee0919e80617530e8205809e3b2184c7dd3d4c2c019589fea67afed61007",
    "2024-25-spring-courses.pdf",
  ],
  [
    "6b7637cb5e69b662ea47b18157e09c2c0bc568d124674527d289129b6ed173b4",
    "2024-25-spring-undergrad.pdf",
  ],
  [
    "0f5ea9b5507cda4fa9319a77e4c120ed7554549f964b30aa7b1ee51fd32fb473",
    "2025-26-fall-courses.pdf",
  ],
  [
    "6b2b58bdf5145252269e14e2af73da7ddb250a88c70977ba484b48f6c283c89f",
    "2025-26-fall-undergrad.pdf",
  ],
  [
    "02dafc32ad8673967cd78d5f9c36c1a193f2f6d3695dffb4f8e7898a54f069bb",
    "2025-26-spring-courses.pdf",
  ],
  [
    "bbae5ee6edb55a84024025fbc073a232361d457b3af76f2343a01e98e65dbab5",
    "2025-26-spring-undergrad.pdf",
  ],
  [
    "cc21d29305f9b67757706eb20d647b20194974dab3fd2b9fcd591b4d1e25a318",
    "2026-27-fall-courses.pdf",
  ],
  [
    "673c79b6338eb8abc9673c10af8773828fac1e155f7352e2764d5383b54ae472",
    "2026-27-fall-undergrad.pdf",
  ],
  [
    "1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c",
    "2026-27-spring-courses.pdf",
  ],
  [
    "05df145832c4a95322acba117d2cf755d48f1d151fa5fdf68876abeab6e627f5",
    "2026-27-spring-undergrad.pdf",
  ],
]);

const ASSET_RE = /^([0-9a-f]{64})\.pdf$/;

/**
 * The Guide course catalog the lists of courses by designation come from,
 * as course-db's newest catalog edition: bump it with the API's data.
 */
export const currentGuideCourses = "2026-27-spring-courses.pdf";

/** The site's copy of `currentGuideCourses`. */
export const currentGuideCoursesHref = ((): string => {
  const sha = [...guideAssets].find(
    ([, name]) => name === currentGuideCourses,
  )?.[0];
  if (sha === undefined) {
    throw new Error(`no archived Guide PDF ${currentGuideCourses}`);
  }
  return `/sources/guide/${sha}.pdf`;
})();

/**
 * The site's inline copy of an archived Guide PDF, at its page if known, for
 * a source whose `archiveUrl` is one of `guideAssets`; any other URL, such as
 * a workbook in git, is returned as it is.
 */
export function guideArchiveHref(
  archiveUrl: string,
  page: number | undefined,
): string {
  if (!archiveUrl.startsWith(GUIDE_ASSETS_URL)) {
    return archiveUrl;
  }
  const sha = ASSET_RE.exec(archiveUrl.slice(GUIDE_ASSETS_URL.length))?.[1];
  if (sha === undefined || !guideAssets.has(sha)) {
    return archiveUrl;
  }
  const href = `/sources/guide/${sha}.pdf`;
  return page === undefined ? href : `${href}#page=${String(page)}`;
}
