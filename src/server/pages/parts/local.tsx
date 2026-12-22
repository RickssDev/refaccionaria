/**
 * Dibujo del local (002, CA1; system.md → Componentes exclusivos): ocupa el lugar de la foto del
 * negocio. Decorativo: el texto de al lado dice lo mismo. Las clases `toldo`, `anaquel-dibujo` y
 * `moto` son las piezas que mueve la ficha M-1.
 */
export function Local() {
  return (
    <svg class="local" viewBox="0 0 600 420" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" data-origen="dibujada" aria-hidden="true">
      <path fill="var(--color-surface)" d="M30 70h540v310H30z" />
      <path d="M20 70h560" />
      <path d="M30 60h540v10H30z" class="relleno" />
      <path fill="var(--color-surface)" d="M150 14h300v56H150z" />
      <g class="acento" stroke-width="4" transform="translate(162 20) rotate(-4 22 22)">
        <path d="M2 2h40v40H2z" />
        <path d="M15 34V11h8a6 6 0 0 1 0 12h-8M23 23l8 11" />
      </g>
      <text x="322" y="50" text-anchor="middle" font-size="23" font-weight="700" fill="currentColor" stroke="none">Motos y cuatrimotos</text>
      <path fill="var(--color-surface)" d="M62 100h316l16 40H46z" />
      <g class="toldo">
        <path fill="var(--color-primary)" d="M62.0 100h39.5l-12.0 40h-43.5z" />
        <path fill="var(--color-surface)" d="M101.5 100h39.5l-8.0 40h-43.5z" />
        <path fill="var(--color-primary)" d="M141.0 100h39.5l-4.0 40h-43.5z" />
        <path fill="var(--color-surface)" d="M180.5 100h39.5l0.0 40h-43.5z" />
        <path fill="var(--color-primary)" d="M220.0 100h39.5l4.0 40h-43.5z" />
        <path fill="var(--color-surface)" d="M259.5 100h39.5l8.0 40h-43.5z" />
        <path fill="var(--color-primary)" d="M299.0 100h39.5l12.0 40h-43.5z" />
        <path fill="var(--color-surface)" d="M338.5 100h39.5l16.0 40h-43.5z" />
      </g>
      <path d="M62 140v240M378 140v240" />
      <path d="M76 196h288M76 250h288" />
      <g class="anaquel-dibujo">
        <circle cx="104" cy="178" r="17" />
        <circle cx="104" cy="178" r="8" />
        <circle cx="142" cy="178" r="17" />
        <circle cx="142" cy="178" r="8" />
        <path class="relleno" d="M176 172h34v24h-34zM214 164h30v32h-30z" />
        <path d="M176 172h34v24h-34zM214 164h30v32h-30zM188 172v8h10v-8" />
        <path d="M262 196v-26l5-6v-6h10v6l5 6v26zM292 196v-26l5-6v-6h10v6l5 6v26zM322 196v-26l5-6v-6h10v6l5 6v26z" />
        <path class="acento" d="M266 182h12M296 182h12M326 182h12" />
        <path class="relleno" d="M84 226h44v24H84z" />
        <path d="M84 226h44v24H84zM132 218h30v32h-30zM84 238h44" />
        <path d="M182 250a20 20 0 0 1 40 0h-8a12 12 0 0 0-24 0zM232 250a20 20 0 0 1 40 0h-8a12 12 0 0 0-24 0z" />
        <circle cx="302" cy="237" r="13" />
        <circle cx="302" cy="237" r="5" />
        <circle cx="338" cy="237" r="13" />
        <circle cx="338" cy="237" r="5" />
      </g>
      <path fill="var(--color-rule)" d="M62 304h316v76H62z" />
      <path fill="var(--color-surface)" d="M52 292h336v14H52z" />
      <path d="M62 342h316M168 306v74M272 306v74" />
      <path fill="var(--color-surface)" d="M96 266h34v26H96z" />
      <path d="M102 274h22M102 281h22" />
      <path d="M412 380V140h132v240" />
      <path d="M412 152h132M412 164h132M412 176h132" />
      <path d="M440 196v34M434 196h12M434 230a6 6 0 1 0 12 0M470 196v40M466 196h8M498 196v26M490 222h16v14h-16z" />
      <path d="M426 190h104" />
      <g class="moto">
        <circle cx="424" cy="354" r="34" fill="var(--color-surface)" />
        <circle cx="424" cy="354" r="27" />
        <circle cx="424" cy="354" r="4" />
        <circle cx="540" cy="354" r="34" fill="var(--color-surface)" />
        <circle cx="540" cy="354" r="27" />
        <circle cx="540" cy="354" r="4" />
        <path d="M424 354l38-12 24 12h54M462 342l10-34M540 354l-26-62" />
        <path fill="var(--color-primary)" d="M466 306c6-14 32-18 46-8l4 12-44 6z" />
        <path fill="currentColor" d="M408 310c18-4 40-4 60 0l2 8h-56z" />
        <path fill="var(--color-rule)" d="M466 322h36v26h-36z" />
        <path d="M472 330h24M472 338h24" />
        <path d="M514 292l-4-18-16-4M510 274l10-2" />
        <circle cx="524" cy="298" r="8" fill="var(--color-surface)" />
        <path d="M506 320a38 38 0 0 1 60 8" />
        <path d="M462 350l-50 6" />
      </g>
      <path d="M6 390h588" stroke-width="3" />
    </svg>
  )
}
