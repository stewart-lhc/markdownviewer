declare module "prismjs" {
  export type Grammar = Record<string, any>;

  type PrismApi = {
    manual: boolean;
    highlight: (text: string, grammar: Grammar, language: string) => string;
  };

  const Prism: PrismApi;
  export default Prism;
}
