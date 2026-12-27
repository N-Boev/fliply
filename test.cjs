const merge=require('./docs/merge.js'),test=require('node:test'),assert=require('node:assert/strict')
const a={id:'a',en:'sky',ru:'небо',k:1},b={id:'b',en:'flower',ru:'цветок',k:2},a2={...a,k:2}
test('Empty phone pulls existing cards',()=>assert.deepEqual(merge([],[],[a,b]),[a,b]))
test('First offline import merges without duplicates',()=>assert.equal(merge([],[a,b],[{...b,id:'c'}]).length,2))
test('Different offline changes',()=>assert.deepEqual(merge([a],[a2],[a,b]),[a2,b]))
test('Remote deletion',()=>assert.deepEqual(merge([a],[a],[]),[]))
test('Local deletion',()=>assert.deepEqual(merge([a],[],[a]),[]))
test('Edit survives concurrent deletion',()=>assert.deepEqual(merge([a],[],[a2]),[a2]))
test('Two different translations preserved',()=>assert.equal(merge([a],[{...a,ru:'небосвод'}],[{...a,ru:'небеса'}]).length,2))
