// Inline local resources for a portable copy. No web server required.
const fs = require('node:fs');
const read = file => fs.readFileSync(__dirname+'/'+file,'utf8');
let html = read('index.html').replace('<link rel="stylesheet" href="style.css">',
  () => '<style>'+read('style.css')+'</style>');
for(const name of ['radio','chart','game']) {
  const source = read(name+'.js');
  html = html.replace('<script src="'+name+'.js"></script>',()=>'<script>'+source+'</script>');
}
fs.writeFileSync(__dirname+'/Signal-Hunt.html',html);
