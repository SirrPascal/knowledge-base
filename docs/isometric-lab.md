# Isometric Protocol Explorer

Open the HTTP lesson, choose a scene, and step from the DNS question to the HTTP response. Select the access switch to see the source MACs it has learned. Select the browser to see its cached DNS answer and TCP state. Rewind to the first local event to clear those observations. The seven captured frames retain their original bytes, sequence numbers and checksums.

Technical Sketch opens first to keep the initial download small. Choose **3D Network Lab** for an orthographic WebGL scene with orbit, pan, zoom, model selection and a top-down camera. **Fit view** restores framing. The view selector also offers **Cyber Blueprint** and **Engineering Blueprint**. Scene choice and the site theme are independent. Sequence and Network share the same event clock. The existing visual walkthrough uses the vector projection.

## Reference and asset review

All four supplied images were available for visual inspection. The cyber reference informed the dark grid and luminous paths. The engineering reference informed the neutral surfaces, blue outlines and equipment silhouettes. The 3D reference informed the raised equipment platforms, camera angle and lit cabinet faces. The sketch reference informed the warm ground plane and fine technical outlines. Review copies stay under ignored captures. The application generates its own geometry.

The model recipes in `src/explorer/lab/models.ts` describe components such as keycaps, drive bays, network ports and antennas. SVG renders their projected faces. The static Astro endpoint emits 20 glTF model files with shared indexed geometry and material references. Several roles share a chassis. Three.js loads the models required by the chosen topology when the learner selects 3D. Its MIT license accompanies the build at `licenses/three.txt`. The choice of Three.js provides glTF loading, ray picking, lighting, shadows and camera controls. The fallback uses the same event and selection state.

## Scope

All 39 approved lessons can use all four renderers. Each device has step-specific observations derived from the trace up to the selected event. The HTTP lesson has additional state for TCP, client DNS cache and HTTP requests. Switched HTTP, DHCP, ARP and the office VoIP environment include a physical access switch. In the VoIP lab, the return-media drop stops at the intermediate firewall. DNS, DHCP and voice devices expose relevant trace observations. Links in broader lessons remain schematic.

There are 16 lessons with complete synthetic Ethernet captures, including the newly serialized SMTP session. SMTP uses an established plaintext TCP relay session with two independent sequence spaces. The other 23 lessons show logical messages. The local practice library adds a wrong ARP target, a missing IPv4 route and a 1428-byte datagram blocked at an MTU of 1280 with DF set.

A fully recursive uncached DNS exchange, TCP teardown and congestion, concurrent independent traffic streams, general route convergence and arbitrary topology editing remain open. The HTTP example starts with an empty client cache and a populated resolver cache. Visual inspection is available across the library. Configurable router, switch and firewall operating systems are outside this milestone. A generalized collision solver for arbitrary camera views and touch-device GPU testing remain open.

## Review artifacts

Each of the four modes has a local PNG and a short WebM of the real application in `captures/isometric/`, named `lab`, `engineering`, `cyber` and `sketch`. Recordings use synthetic lesson traffic. The validation report below covers local builds only.

The full production-origin verification passed 155 unit tests and 42 browser tests. Astro reported zero diagnostics. The build verified 100 pages, 3,362 internal links, 70 indexed pages, three excluded drafts, metadata, RSS and sitemap. The secret scanner passed. The subpath build and all three renderer browser tests passed under `/knowledge-base/`. The root build was restored afterward.

For the HTTP lesson the initial script measured 117,500 bytes (41,201 gzip). Selecting 3D loaded another 647,285 bytes (161,318 gzip) of JavaScript and four local model files totalling 17,640 bytes (4,110 gzip individually). The previous visual milestone measured about 38 KB gzip for its workspace. A local headless Chromium run using software WebGL took 1.33 seconds from selecting 3D until the four device controls appeared. This timing includes browser automation and varies with GPU, cache and network. The three SVG styles can run without the WebGL dependency.

The repository changes, screenshots and recordings are local. The existing production deployment and Cloudflare build trigger were outside this operation.

At 390, 800 and 1440 pixels in both interface themes, the four HTTP device labels fit inside the default 3D canvas without overlapping. All six captures had zero page overflow and the browser reported zero client errors. The screenshots are named `http-{width}-{theme}.png` in the same review directory.

A separate Chromium smoke run opened each of the 39 lessons in each of the four scene modes. All 156 selections rendered selectable devices with zero client errors. Detailed packet and device-state checks targeted the HTTP exchange.
