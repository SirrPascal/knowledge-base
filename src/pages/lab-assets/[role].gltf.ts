import { roles, finishes, model, type Role } from '../../explorer/lab/models';
import type { APIRoute } from 'astro';
export const getStaticPaths = () => roles.map((role) => ({ params: { role } }));
// Shared indexed cube with flat face normals. glTF nodes reference material variants.
export const GET: APIRoute = ({ params }) => {
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  for (const [axis, sign, u, v] of [
    [0, 1, 1, 2],
    [0, -1, 2, 1],
    [1, 1, 2, 0],
    [1, -1, 0, 2],
    [2, 1, 0, 1],
    [2, -1, 1, 0],
  ] as const) {
    const start = positions.length / 3;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = [0, 0, 0],
        n = [0, 0, 0];
      p[axis] = sign * 0.5;
      p[u] = a! * 0.5;
      p[v] = b! * 0.5;
      n[axis] = sign;
      positions.push(...p);
      normals.push(...n);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const buffers = [
    new Float32Array(positions),
    new Float32Array(normals),
    new Uint16Array(indices),
  ].map((a) => Buffer.from(a.buffer));
  const data = Buffer.concat(buffers);
  const nodes = model(params.role as Role).map(([x, y, z, w, h, d, mesh]) => ({
    mesh,
    translation: [x, y, z],
    scale: [w, h, d],
  }));
  const materials = finishes.map((color) => ({
    pbrMetallicRoughness: {
      baseColorFactor: [
        ...color
          .slice(1)
          .match(/../g)!
          .map((s) => (parseInt(s, 16) / 255) ** 2.2),
        1,
      ],
      metallicFactor: 0.22,
      roughnessFactor: 0.58,
    },
  }));
  return new Response(
    JSON.stringify({
      asset: { version: '2.0', generator: 'Engineering Hub' },
      scene: 0,
      scenes: [{ nodes: nodes.map((_, i) => i) }],
      nodes,
      materials,
      meshes: materials.map((_, material) => ({
        primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material }],
      })),
      buffers: [
        {
          uri: 'data:application/octet-stream;base64,' + data.toString('base64'),
          byteLength: data.length,
        },
      ],
      bufferViews: buffers.map((b, i) => ({
        buffer: 0,
        byteOffset: buffers.slice(0, i).reduce((n, a) => n + a.length, 0),
        byteLength: b.length,
      })),
      accessors: [
        {
          bufferView: 0,
          componentType: 5126,
          count: 24,
          type: 'VEC3',
          min: [-0.5, -0.5, -0.5],
          max: [0.5, 0.5, 0.5],
        },
        { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' },
        { bufferView: 2, componentType: 5123, count: 36, type: 'SCALAR' },
      ],
    }),
    { headers: { 'Content-Type': 'model/gltf+json' } },
  );
};
