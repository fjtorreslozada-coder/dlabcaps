// RECIPES. Each style of the quote builder is only a list of modules. Anything a recipe leaves out comes from the modules.
// spots, unit: where the builder's own drawing puts a logo (front height, side place and height, back height, top place, under-visor place) and the size of a drawing unit at front and side.
export const PRESETS = {
  '6 Panel Structured Hat': { profile: 'mid', panels: 'six', visor: 'curved', spots: [0.6, 0.54, 0.42, 0.68, 0.7, 1.13], unit: [0.25, 0.19] },
  '6 Panel Flat Brim': { profile: 'high', panels: 'six', visor: 'flat', spots: [0.52, 0.48, 0.45, 0.66, 0.25, 1.1], unit: [0.21, 0.19] },
  'Dad Hat': { profile: 'low', panels: 'six', visor: 'relaxed', oneColor: 1, spots: [0.55, 0.52, 0.46, 0.72, 0.66, 1.1], unit: [0.29, 0.25] },
  '7 Panel Running Cap': { profile: 'sport', panels: 'seven', visor: 'sport', bind: 1, spots: [0.75, 0.55, 0.45, 0.52, 0.5, 1.11], unit: [0.27, 0.23] },
  '5 Panel Camp Cap': { profile: 'camp', panels: 'camp', visor: 'square', spots: [0.43, 0.565, 0.43, 0.61, 0.455, 1.13], unit: [0.27, 0.24] },
  '5 Panel Curved Brim': { profile: 'mid', panels: 'five', visor: 'curved', spots: [0.52, 0.52, 0.46, 0.66, 0.26, 1.1], unit: [0.24, 0.2] },
  '5 Panel Flat Brim': { profile: 'high', panels: 'five', visor: 'flat', eyelets: '', spots: [0.52, 0.48, 0.45, 0.66, 0.25, 1.1], unit: [0.24, 0.21] },
};

// Finished designs: a recipe plus colours, fabrics and artwork, as the modular builder saves them. art: src is a name in modules/logos.js, w is inches, x and y are centimetres from the middle of the place.
export const DESIGNS = {
  'AFTER Retro Runner': { profile: 'camp', panels: 'camp', visor: 'square', bind: 'visor', closure: 'Nylon Strap with Clip', band: '#a6ec00', colors: { crown: '#f7f8fa', plb: '#005ad2', prb: '#005ad2', visor: '#ff1f80', under: '#ff1f80', bind: '#ffe000', tape: '#f7f8fa', sweat: '#f7f8fa' }, fabrics: { crown: 'Waterproof', prs: 'Mesh', pls: 'Mesh' }, art: [{ src: 'after', color: '#ffe000', patch: '#071b58', t: 'Silicone Patch', loc: 'Front', w: 2.9, x: 0, y: 0 }] },
  'AFTER Electric Blue': { profile: 'sport', panels: 'brow', visor: 'relaxed', rope: '#ffdc00', closure: 'Snapback', band: '#0a4ee0', colors: { crown: '#0047d9', button: '#ff1675', under: '#ff1675', tape: '#062a86', sweat: '#07256e' }, fabrics: { crown: 'Polyester' }, art: [{ src: 'after', color: '#ffdc00', t: 'Puff Print', loc: 'Front', w: 4, x: 0, y: 0 }, { src: 'lema', color: '#ffdc00', t: 'Flat Embroidery', loc: 'Back', w: 3.9, x: 0, y: 0.3 }] },
};
