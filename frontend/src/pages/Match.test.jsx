import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API } from '../services/api.js';
import { salvarPreferencias } from '../utils/preferencias.js';
import Match from './Match.jsx';

const auth = vi.hoisted(() => ({ valor: null }));
vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => auth.valor }));
vi.mock('../hooks/useCelular.js', () => ({ useCelular: () => false }));

const PERFIL = { id: 7, name: 'Ana Silva', avatar_id: null };
// Média simples dos eixos (score da API): (0,2 + 0,8) / 2 = 50%. Com o peso padrão 70/30 a sinergia exibida é 38%.
const PESSOA = {
  id: 26,
  name: 'Camila Rocha',
  avatar_id: null,
  city: 'Manaus',
  position: 'Analista',
  department: 'Engenharia',
  shared_interests: ['Figma', 'Fotografia'],
  affinity: { score: 0.5, technical: 0.2, personal: 0.8 },
};

function montar() {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/match/5', state: { pessoaId: 26 } }]}>
      <Routes>
        <Route path="/match/:id" element={<Match />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  auth.valor = { perfil: PERFIL };
  vi.spyOn(API, 'pessoa').mockResolvedValue(PESSOA);
  vi.spyOn(API, 'quebraGelo').mockResolvedValue({ match_summary: 'Que tal falar de Figma?' });
});
afterEach(() => vi.restoreAllMocks());

describe('Match (comemoração)', () => {
  it('mostra a mesma sinergia da Descoberta e do perfil, com o equilíbrio padrão 70/30', async () => {
    montar();
    expect(await screen.findByText('É um Match Bilateral!')).toBeInTheDocument();
    expect(screen.getByText('38%')).toBeInTheDocument();
    expect(screen.queryByText('50%')).not.toBeInTheDocument();
  });

  it('respeita o equilíbrio escolhido pela pessoa (50/50 volta à média dos eixos)', async () => {
    salvarPreferencias(PERFIL.id, { pesoProfissional: 50 });
    montar();
    expect(await screen.findByText('É um Match Bilateral!')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('sem os eixos na resposta, usa o score da API', async () => {
    vi.spyOn(API, 'pessoa').mockResolvedValue({ ...PESSOA, affinity: { score: 0.42 } });
    montar();
    expect(await screen.findByText('É um Match Bilateral!')).toBeInTheDocument();
    expect(screen.getByText('42%')).toBeInTheDocument();
  });
});
