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
const main = html.match(/<main id="MainContent"[^>]*>([\s\S]*?)<\/main>/)[1];
const parts = main.trim().split(/\n      (?=<section )/);
const names = ['Slideshow','Customer logos','Categories','How it works','Featured products','Holiday designs','Custom studio','Before and after','Testimonials','Install Lumise','FAQs'];
if (parts.length !== names.length) throw Error('Check homepage sections');
const sections = {};
parts.forEach((part,i) => {
  const id = names[i].toLowerCase().replaceAll(' ','_');
  const type = 'lm-web-' + id.replaceAll('_','-');
  sections[id] = {type,settings:{}};
  const schema = {name:names[i],class:'lm-web-section',settings:[]};
  writeFileSync('sections/' + type + '.liquid', part.trimEnd() + '\n{% schema %}\n' + JSON.stringify(schema,null,2) + '\n{% endschema %}\n');
});
writeFileSync('layout/lm-web.liquid',html.replace(main,'\n      {{ content_for_layout }}\n    ')
  .replace('<style>', '<style>\n      .lm-web-section { display: contents; }').replace(/[ \t]+$/gm,''));
writeFileSync('templates/index.json',JSON.stringify({layout:'lm-web',sections,order:Object.keys(sections)},null,2)+'\n');
console.log(files.size,'assets',parts.length,'sections');
