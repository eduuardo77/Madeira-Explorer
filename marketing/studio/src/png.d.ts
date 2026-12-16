// Remotion's bundler turns an imported PNG into its address.
declare module '*.png' {
  const src: string;
  export default src;
}
