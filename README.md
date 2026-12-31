# Dara Mustafa: programmer and software developer in Duhok, Kurdistan, Iraq

The source of **[daramustafa.dev](https://daramustafa.dev/)**, the portfolio of Dara Mustafa Saleem.

I'm a software developer with 6+ years of experience and Chief Technology Officer at Gulsher Group in Duhok, in the
Kurdistan Region of Iraq. I build web applications, business systems and AI tools.

- [About me and frequent questions](https://daramustafa.dev/about/), also in [Arabic](https://daramustafa.dev/ar/) and [Kurdish](https://daramustafa.dev/ku/)
- [All 29 projects](https://daramustafa.dev/#projects), such as [Wan Hotel](https://daramustafa.dev/project/wan-hotel/), [Gulsher HR](https://daramustafa.dev/project/gulsher-hr/) and [KurdRay](https://daramustafa.dev/project/kurdray-xray-detection/)
- [LinkedIn](https://www.linkedin.com/in/dara01/) and [email](mailto:Daramistefa30@gmail.com), for freelance projects, consulting and full-time roles

## How the site is built

React, TypeScript and Vite. The robot in the hero and the brush strokes are drawn with plain WebGL, without a 3D library.
Every page is written out as complete HTML when the site is built, so it can be read without scripts too.

```bash
npm install
npm run dev      # http://localhost:8080
npm run build    # the finished site, in dist/
```

| Where | What |
| --- | --- |
| `src/data/projects.ts`, `src/components/pages/cases.ts` | The projects and their stories |
| `src/components/pages/content.ts` | The texts of the home page |
| `src/components/pages/profiles.ts` | The page about me, in three languages |
| `src/seo` | Titles, descriptions and facts for search engines |
| `scripts/pages.mjs` | Writes the pages, the sitemap and `llms.txt` |
| `public/og` | The pictures of shared links, 1200 × 630, one for each project |

Every push to `main` is published with GitHub Pages.
