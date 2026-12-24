// The ramp-to-deck joint, registered bridge, fork and portal are original.
// The stair foot passes east of the pine. At the entrance stay west of the mark.
export const goals=[[141.23,201.6],[141.25,200.28],[139.23,200.1],[139.475,196],[144,196],[153,196],[162,196],[171,196],[174,196],[174,194.3],[174,189.7],[174,184.2],[174,179],[174,174]];
export const names=['deck','step','foot','lane','west','crest','east','trail','bend','entrance','slope','gallery','roof-approach','photo'];
export const pace=.75;
export const targets=[...goals,...goals.slice(0,-1).reverse(),[141.03,201.60]];
export const labels=[...names,...names.slice(0,-1).reverse().map(s=>'back-'+s),'platform'];
