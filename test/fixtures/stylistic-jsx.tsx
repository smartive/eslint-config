import type { ReactNode } from 'react';

type Props = { label?: string; icon?: ReactNode; children?: ReactNode };

const Card = ({ label }: Props): ReactNode => <span>{label}</span>;

const Icon = (): ReactNode => <svg />;

const Test_component = Card;

const SVG = Icon;

// a string literal prop value needs no curly braces
export const CurlyProp = (): ReactNode => <Card label={'hello'} />;

// a string literal child needs no curly braces either
export const CurlyChild = (): ReactNode => <Card>{'hello'}</Card>;

// a component without children should close itself
export const NotSelfClosing = (): ReactNode => <Card label="hello"></Card>;

// a component name that is neither PascalCase nor a DOM element
export const BadName = (): ReactNode => <Test_component />;

// an empty DOM element should close itself too: `html: true`
export const EmptyDiv = (): ReactNode => <div></div>;

// a JSX element as a prop value needs braces: `propElementValues: 'always'`
export const BareElementProp = (): ReactNode => <Card icon=<Icon /> />;

// a template literal without expressions is just a string
export const CurlyTemplate = (): ReactNode => <Card label={`hello`} />;

// an all-caps name is not PascalCase either
export const AllCaps = (): ReactNode => <SVG />;
