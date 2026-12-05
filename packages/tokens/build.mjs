import StyleDictionary from 'style-dictionary';
const dictionary=new StyleDictionary({
 source:['source.json'],
 platforms:{
  css:{transformGroup:'css',buildPath:'./',files:[{destination:'theme.css',format:'css/variables'}]},
  json:{buildPath:'./generated/',files:[{destination:'tokens.json',format:'json/flat'}]},
  types:{transformGroup:'js',buildPath:'./generated/',files:[{destination:'tokens.d.ts',format:'typescript/es6-declarations'}]}
 }
});
await dictionary.buildAllPlatforms();
