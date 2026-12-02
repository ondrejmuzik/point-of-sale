import React from 'react';
import { Settings } from 'lucide-react';
import { EVENT_NAME, EVENT_YEAR } from '../../constants/appInfo';


const Header = ({ onSettingsClick }) => {
  return (
    <header className="hero header">
      <div className="hero-body">
        <div className="container has-text-centered">
          <h1 className="title is-inline has-text-white">{EVENT_NAME}&nbsp;{EVENT_YEAR}</h1>
        </div>
      </div>
      <button
        onClick={onSettingsClick}
        className="button is-small header-settings-button"
        title="Nastavení"
      >
        <Settings size={20} color="white" />
      </button>
    </header>
  );
};

export default Header;
