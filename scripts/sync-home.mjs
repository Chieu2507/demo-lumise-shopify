// Run from the theme root after updating prototype/index.html or its assets.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';

const files = new Map();
function asset(path) {
  if (files.has(path)) return files.get(path);
  let data = readFileSync('prototype/assets/' + path);
  if (/\.(css|js)$/.test(path)) {
    data = data.toString().replace(/(from ['"]|url\(['"]?)\.\/([\w./-]+)(?:\?v=[\w-]+)?/g,
      (_, prefix, dependency) => {
        const file = asset(dependency);
        const version = createHash('sha256').update(readFileSync('assets/' + file)).digest('hex').slice(0,12);
        return prefix + './' + file + '?v=' + version;
      });
  }
  const name = existsSync('assets/' + path) && Buffer.from(data).equals(readFileSync('assets/' + path))
    ? path : 'lm-web-' + path.replaceAll('/', '-');
  writeFileSync('assets/' + name, data);
  files.set(path, name);
  return name;
}
const url = path => "{{ '" + asset(path) + "' | asset_url }}";
let html = readFileSync('prototype/index.html','utf8')
  .replace(/<template id="previous-homepage">[\s\S]*?<\/template>/,'')
  .replace(/\.\/assets\/([\w/-]+\.\w+)(?:\?v=[\w-]+)?/g, (_, path) => url(path))
  .replace(/'lumise-(?:studio-)?[\w-]+\.webp'/g, (value, i, source) =>
    source.slice(i + value.length).startsWith(' | asset_url') ? value : '"' + url(value.slice(1,-1)) + '"')
  .replace("'./assets/' + asset", 'asset')
  .replace("'./assets/holiday-' + design.holiday + '.svg'", '({' +
    ['gift','gingerbread','tree'].map(k => k + ': "' + url('holiday-' + k + '.svg') + '"').join(', ') + '})[design.holiday]')
  .replace('</head>', '{{ content_for_header }}\n  </head>');
if (html.includes('./assets/')) throw Error('Unresolved asset');
// Share navigation, footer and demo inventory between the homepage and /collections/all.
function share(name, pattern) {
  const fragment = html.match(pattern)?.[0];
  if (!fragment) throw Error('Missing storefront fragment: ' + name);
  const markup = fragment.replace(/href="#(top|how-it-works|what-you-can-make|product-categories|try-product-options|faqs)"/g,
    'href="{% if request.page_type != \'index\' %}{{ routes.root_url }}{% endif %}#$1"');
  writeFileSync('snippets/' + name + '.liquid', '{% doc %}Generated from prototype/index.html by scripts/sync-home.mjs.{% enddoc %}\n' + markup.trimEnd() + '\n');
  html = html.replace(fragment, "{% render '" + name + "' %}");
}
html = html.replaceAll('https://demo.lumise.com/woocommerce/shop/', '{{ routes.all_products_collection_url }}')
  .replaceAll('https://lumise-product-personalizer.myshopify.com/products/personalized-t-shirt', '/products/personalized-t-shirt')
  .replaceAll('action="/search"', 'action="{{ routes.search_url }}"')
  .replaceAll('href="/cart"', 'href="{{ routes.cart_url }}"')
  .replaceAll('href="#live-demos" data-view-group="all"', 'href="{{ routes.all_products_collection_url }}"');
share('lm-catalog-cards', /<li class="lm-featured-product"[\s\S]*?(?=\s*<\/ul>)/);
share('lm-site-header', /<a href="#MainContent"[\s\S]*?(?=\s*<main id="MainContent")/);
share('lm-site-footer', /<footer class="lm-storefront-footer"[\s\S]*?<\/footer>/);
const main = html.match(/<main id="MainContent"[^>]*>([\s\S]*?)<\/main>/)[1];
const parts = main.trim().split(/\n      (?=<section )/);
const names = ['Slideshow','Customer logos','Categories','How it works','Featured products','Holiday designs','Custom studio','Before and after','Testimonials','Install Lumise','FAQs'];
if (parts.length !== names.length) throw Error('Check homepage sections');
const sections = {};
parts.forEach((part,i) => {
  const id = names[i].toLowerCase().replaceAll(' ','_');
  if (id === 'featured_products') part = part.replace('</ul>', "</ul>\n        <template data-cart-extras>{% render 'lm-catalog-extras' %}</template>");
  const type = 'lm-web-' + id.replaceAll('_','-');
  sections[id] = {type,settings:{}};
  const schema = {name:names[i],class:'lm-web-section',settings:[]};
  writeFileSync('sections/' + type + '.liquid', part.trimEnd() + '\n{% schema %}\n' + JSON.stringify(schema,null,2) + '\n{% endschema %}\n');
});
writeFileSync('layout/lm-web.liquid',html.replace(main,'\n      {{ content_for_layout }}\n    ')
  .replace('<style>', '<style>\n      .lm-web-section { display: contents; }').replace(/[ \t]+$/gm,''));
writeFileSync('templates/index.json',JSON.stringify({layout:'lm-web',sections,order:Object.keys(sections)},null,2)+'\n');
console.log(files.size,'assets',parts.length,'sections');
