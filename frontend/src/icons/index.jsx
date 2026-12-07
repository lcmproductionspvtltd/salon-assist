import { createElement } from 'react';
import ICONS from './icon-data';

/**
 * Renders one line icon as inline SVG. Same props as the original Lucide
 * components: className, size, strokeWidth, style, plus any SVG attribute.
 */
export function Icon({ name, size = 24, strokeWidth = 2, className = '', ...rest }) {
  const nodes = ICONS[name] || [];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}

const make = (name) => {
  const Component = (props) => <Icon name={name} {...props} />;
  Component.displayName = name;
  return Component;
};

export const ArrowLeft = make('ArrowLeft');
export const ArrowRight = make('ArrowRight');
export const Banknote = make('Banknote');
export const Briefcase = make('Briefcase');
export const Calendar = make('Calendar');
export const CalendarCheck = make('CalendarCheck');
export const Car = make('Car');
export const Check = make('Check');
export const CheckCircle2 = make('CheckCircle2');
export const ChevronDown = make('ChevronDown');
export const ChevronUp = make('ChevronUp');
export const Clock = make('Clock');
export const Compass = make('Compass');
export const CreditCard = make('CreditCard');
export const DollarSign = make('DollarSign');
export const Download = make('Download');
export const Facebook = make('Facebook');
export const Flower2 = make('Flower2');
export const Heart = make('Heart');
export const Home = make('Home');
export const Instagram = make('Instagram');
export const Loader2 = make('Loader2');
export const Lock = make('Lock');
export const LogOut = make('LogOut');
export const Mail = make('Mail');
export const MapPin = make('MapPin');
export const Menu = make('Menu');
export const Minus = make('Minus');
export const Moon = make('Moon');
export const Package = make('Package');
export const Plus = make('Plus');
export const Scissors = make('Scissors');
export const Search = make('Search');
export const Send = make('Send');
export const Share2 = make('Share2');
export const ShoppingBag = make('ShoppingBag');
export const SlidersHorizontal = make('SlidersHorizontal');
export const Smartphone = make('Smartphone');
export const Sparkles = make('Sparkles');
export const Star = make('Star');
export const Store = make('Store');
export const Sun = make('Sun');
export const Trash2 = make('Trash2');
export const TrendingDown = make('TrendingDown');
export const TrendingUp = make('TrendingUp');
export const Twitter = make('Twitter');
export const User = make('User');
export const UserPlus = make('UserPlus');
export const X = make('X');
export const Zap = make('Zap');
export const Users = make('Users');
export const LogIn = make('LogIn');
export const Receipt = make('Receipt');
export const Wrench = make('Wrench');
export const PawPrint = make('PawPrint');
export const ArrowUpRight = make('ArrowUpRight');
