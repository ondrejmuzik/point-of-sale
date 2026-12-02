import React from 'react';

const SuccessMessage = ({ message, isError = false }) => {
  return (
    <div className="success-overlay">
      <div className={`notification ${isError ? 'is-danger' : 'is-success'} is-size-5 has-text-weight-bold`}>
        {message}
      </div>
    </div>
  );
};

export default SuccessMessage;
