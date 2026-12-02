import { createPortal } from 'react-dom';
import Modal from '../common/Modal';
import { DEFAULT_PREFERENCES, usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/FeedbackContext';

/* Panel de preferencias de visualización (H7.2). Los cambios se aplican al instante. */
const OPTIONS = [
  {
    key: 'textSize',
    label: 'Tamaño del texto',
    help: 'Agranda los textos de toda la aplicación.',
    choices: [
      { value: 'normal', label: 'Normal' },
      { value: 'large', label: 'Grande' },
      { value: 'xlarge', label: 'Muy grande' },
    ],
  },
  {
    key: 'density',
    label: 'Densidad de las tablas',
    help: 'La vista compacta muestra más filas en la pantalla.',
    choices: [
      { value: 'comfortable', label: 'Cómoda' },
      { value: 'compact', label: 'Compacta' },
    ],
  },
  {
    key: 'contrast',
    label: 'Contraste',
    help: 'El contraste alto oscurece textos secundarios y bordes.',
    choices: [
      { value: 'normal', label: 'Normal' },
      { value: 'high', label: 'Alto' },
    ],
  },
  {
    key: 'motion',
    label: 'Animaciones',
    help: 'Reduce los movimientos y transiciones de la interfaz.',
    choices: [
      { value: 'normal', label: 'Activadas' },
      { value: 'reduced', label: 'Reducidas' },
    ],
  },
];

export default function PreferencesModal({ isOpen, onClose }) {
  const { prefs, setPreference, resetPreferences } = usePreferences();
  const toast = useToast();
  const isDefault = OPTIONS.every((o) => prefs[o.key] === DEFAULT_PREFERENCES[o.key]);

  const restore = () => {
    resetPreferences();
    toast.info({ title: 'Preferencias restablecidas', message: 'Se aplicaron los valores predeterminados.', duration: 3000 });
  };

  // Se monta en <body>: dentro de la barra superior quedaría recortado por su contexto de apilamiento.
  return createPortal(
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Preferencias de visualización"
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={restore} disabled={isDefault}
            title={isDefault ? 'Ya se usan los valores predeterminados' : 'Volver a los valores predeterminados'}>
            Restablecer
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>Listo</button>
        </>
      )}
    >
      <p className="prefs-intro">Los cambios se aplican al instante y se recuerdan la próxima vez que inicies sesión en este navegador.</p>
      {OPTIONS.map((option) => (
        <fieldset key={option.key} className="prefs-group">
          <legend className="form-label">{option.label}</legend>
          <div className="prefs-choices" role="radiogroup" aria-label={option.label}>
            {option.choices.map((choice) => (
              <label key={choice.value} className={`prefs-choice${prefs[option.key] === choice.value ? ' active' : ''}`}>
                <input
                  type="radio"
                  name={option.key}
                  value={choice.value}
                  checked={prefs[option.key] === choice.value}
                  onChange={() => setPreference(option.key, choice.value)}
                />
                {choice.label}
              </label>
            ))}
          </div>
          <p className="prefs-help">{option.help}</p>
        </fieldset>
      ))}
    </Modal>,
    document.body,
  );
}
