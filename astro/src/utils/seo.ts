import type {
  BreadcrumbList,
  CollectionPage,
  CreativeWork,
  Person,
  Thing,
  WebSite,
} from "schema-dts";

import { getImage } from "astro:assets";

import { getOgImageProps } from "@utils/sanity";
import { PERSON, SOCIALS } from "@utils/site";

import type { Media, OgImage, Project, RawImage } from "../types";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

export const truncate = (text: string | undefined, max = 155) => {
  if (!text) return undefined;
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.lastIndexOf(" ", max - 1);
  return clean.slice(0, cut > 0 ? cut : max - 1).replace(/[,.;:]$/, "") + "…";
};

export const muxThumbnailUrl = (playbackId: string) =>
  `https://image.mux.com/${playbackId}/thumbnail.jpg?width=${OG_WIDTH}&height=${OG_HEIGHT}&fit_mode=smartcrop&time=0`;

export const sanityOgImage = (
  image: RawImage | undefined,
  alt?: string
): OgImage | undefined =>
  image?.asset?._ref
    ? { ...getOgImageProps(image, OG_WIDTH), alt: image.alt || alt }
    : undefined;

export const mediaOgImage = (
  media: Media | undefined,
  alt?: string
): OgImage | undefined => {
  if (media?.type === "image") return sanityOgImage(media.image, alt);

  const playbackId = media?.video?.asset?.playbackId;
  if (media?.type === "video" && playbackId) {
    return {
      url: muxThumbnailUrl(playbackId),
      width: OG_WIDTH,
      height: OG_HEIGHT,
      alt,
    };
  }
};

export const localOgImage = async (
  src: ImageMetadata,
  site: URL,
  alt?: string
): Promise<OgImage> => {
  const image = await getImage({ src, width: OG_WIDTH, format: "jpg" });

  return {
    url: new URL(image.src, site).href,
    width: Number(image.attributes.width),
    height: Number(image.attributes.height),
    alt,
  };
};

// --- JSON-LD ---

const personId = (site: URL) => new URL("/#person", site).href;
const websiteId = (site: URL) => new URL("/#website", site).href;

const absolute = (path: string, site: URL) => new URL(path, site).href;

export const projectUrl = (project: Project, site: URL) =>
  absolute(`/development/${project.slug.current}/`, site);

export const siteSchema = (site: URL, description?: string): Thing[] => {
  const person: Person = {
    "@type": "Person",
    "@id": personId(site),
    name: PERSON.name,
    alternateName: PERSON.alternateName,
    jobTitle: PERSON.jobTitle,
    description,
    url: site.href,
    email: `mailto:${PERSON.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: PERSON.locality,
      addressRegion: PERSON.region,
      addressCountry: PERSON.country,
    },
    knowsAbout: PERSON.knowsAbout,
    sameAs: SOCIALS.map((social) => social.url),
  };

  const website: WebSite = {
    "@type": "WebSite",
    "@id": websiteId(site),
    url: site.href,
    name: PERSON.name,
    alternateName: PERSON.alternateName,
    inLanguage: "en-AU",
    publisher: { "@id": personId(site) },
  };

  return [person, website];
};

export const projectSchema = (
  project: Project,
  site: URL,
  { description, image }: { description?: string; image?: OgImage }
): Thing[] => {
  const url = projectUrl(project, site);

  const work: CreativeWork = {
    "@type": "CreativeWork",
    "@id": `${url}#work`,
    url,
    name: project.title,
    description,
    image: image?.url,
    dateCreated: project.date,
    keywords: [...(project.categories || []), ...(project.software || [])].join(
      ", "
    ),
    creator: { "@id": personId(site) },
    contributor: project.collaborators?.map((name) => ({
      "@type": "Person",
      name,
    })),
    isPartOf: { "@id": websiteId(site) },
  };

  const breadcrumbs: BreadcrumbList = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.href },
      {
        "@type": "ListItem",
        position: 2,
        name: "Development",
        item: absolute("/development/", site),
      },
      { "@type": "ListItem", position: 3, name: project.title, item: url },
    ],
  };

  return [work, breadcrumbs];
};

export const projectListSchema = (
  projects: Project[],
  site: URL,
  { name, description }: { name: string; description: string }
): Thing[] => {
  const page: CollectionPage = {
    "@type": "CollectionPage",
    url: absolute("/development/", site),
    name,
    description,
    author: { "@id": personId(site) },
    isPartOf: { "@id": websiteId(site) },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: project.title,
        url: projectUrl(project, site),
      })),
    },
  };

  return [page];
};
