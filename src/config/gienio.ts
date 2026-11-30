import { formatMoney, getCurrentLocation, getFreeZoneCapacity } from '../engine/economy';
import type { GameState } from '../engine/types';

export interface GienioOutcome {
  toast: string;
  toastType: 'info' | 'success' | 'warn';
}

export interface GienioPrank {
  id: string;
  peekLine: string;
  title: string;
  story: string;
  optALabel: string;
  optBLabel?: string;
  applyA: (state: GameState) => GienioOutcome;
  applyB?: (state: GameState) => GienioOutcome;
}

function scaledGift(state: GameState, base: number): number {
  const mult = 1 + (getCurrentLocation(state).level - 1) * 0.2;
  return Math.round((base * mult) / 50) * 50;
}

export const GIENIO_PRANKS: GienioPrank[] = [
  {
    id: 'pickle_jar_coins',
    peekLine: 'Psst! Wykopałem coś pod sosną!',
    title: 'Gienio i słoik po ogórkach',
    story:
      'Gienio wyturlał spod krzaków wielki słoik po kiszonych ogórkach wypchany po brzegi pięciozłotówkami z zeszłego sezonu i z dumą stawia go na ladzie recepcji.',
    optALabel: 'Przybij piątkę i odbierz znalezisko!',
    applyA: (state) => {
      const cash = scaledGift(state, 650);
      state.money += cash;
      state.stats.totalRevenue += cash;
      return {
        toast: `Prezent od Gienia: +${formatMoney(cash)} ze słoika pod sosną!`,
        toastType: 'success'
      };
    }
  },
  {
    id: 'belly_slide_clean',
    peekLine: 'Zrobiłem ślizgawkę w łazienkach!',
    title: 'Wielkie szorowanie na brzuchu',
    story:
      'Gienio wylał sosnowy płyn do podłóg w sanitariatach i urządził sobie tor saneczkowy na własnym brzuchu. Ku zdziwieniu wszystkich kafelki lśnią teraz jak w katalogu!',
    optALabel: 'Pochwal Gienia (100% czystości WC i napiwek)',
    applyA: (state) => {
      const bonus = scaledGift(state, 300);
      state.money += bonus;
      state.stats.totalRevenue += bonus;
      state.grid.forEach((t) => {
        if (t.building?.type === 'sanitary') {
          t.building.cleanliness = 100;
        }
      });
      return {
        toast: `Gienio wypolerował łazienki do 100% i zebrał +${formatMoney(bonus)} napiwków!`,
        toastType: 'success'
      };
    }
  },
  {
    id: 'pinecone_juggling',
    peekLine: 'Patrz jak żongluję szyszkami!',
    title: 'Pokaz akrobacji przy ognisku',
    story:
      'Gienio wskoczył na pieniek pośrodku pola i zaczął żonglować pięcioma szyszkami naraz. Zachwyceni turyści kręcą filmiki i polecają kemping znajomym!',
    optALabel: 'Ukłoń się razem z Gieniem (+0.15 oceny i nowi goście)',
    applyA: (state) => {
      state.rating = Math.min(5.0, Number((state.rating + 0.15).toFixed(2)));
      state.grid.forEach((t) => {
        if (t.building?.type === 'free_meadow' && !t.building.broken) {
          const cap = getFreeZoneCapacity(t.building.level);
          t.building.campers = Math.min(cap, (t.building.campers || 0) + 1);
        }
      });
      return {
        toast: 'Pokaz Gienia podbił serca biwakowiczów: ocena +0.15!',
        toastType: 'success'
      };
    }
  },
  {
    id: 'banana_wrench',
    peekLine: 'Naprawiłem to bananem!',
    title: 'Złota rączka Gienio',
    story:
      'Gienio chodził po polu z wielkim kluczem francuskim na ramieniu, popukał trzy razy w skrzynki techniczne i jeszcze znalazł zwitek banknotów za automatem.',
    optALabel: 'Odbierz łup i przegląd techniczny!',
    applyA: (state) => {
      const cash = scaledGift(state, 500);
      state.money += cash;
      state.stats.totalRevenue += cash;
      state.grid.forEach((t) => {
        if (t.building?.broken) {
          t.building.broken = false;
        }
      });
      return {
        toast: `Gienio usunął usterki na polu i przyniósł +${formatMoney(cash)}!`,
        toastType: 'success'
      };
    }
  },
  {
    id: 'soda_crate_heist',
    peekLine: 'Mam skrzynkę oranżady!',
    title: 'Tajemnicza dostawa oranżady',
    story:
      'Gienio przytargał z leśnego parkingu porzuconą skrzynkę chłodnej oranżady w szklanych butelkach i zaczął ją sprzedawać spod parasola w zamian za uśmiechy i drobniaki.',
    optALabel: 'Wpisz utarg do kasy kempingu!',
    applyA: (state) => {
      const cash = scaledGift(state, 850);
      state.money += cash;
      state.todayFinance.bar += cash;
      state.stats.totalRevenue += cash;
      return {
        toast: `Stoisko Gienia z oranżadą zarobiło +${formatMoney(cash)}!`,
        toastType: 'success'
      };
    }
  },
  {
    id: 'lost_fanny_pack',
    peekLine: 'Ktoś zgubił nerkę przy pomoście!',
    title: 'Uczciwy znalazca Gienio',
    story:
      'Gienio wyłowił z trzcin saszetkę zapominalskiego właściciela kampera i założył ją sobie na głowę jak czapkę. Wzruszony turysta od razu wypłacił wysokie znaleźne!',
    optALabel: 'Przyjmij znaleźne i podrap Gienia za uchem',
    applyA: (state) => {
      const cash = scaledGift(state, 1100);
      state.money += cash;
      state.stats.totalRevenue += cash;
      return {
        toast: `Znaleźne za uczciwość Gienia: +${formatMoney(cash)}!`,
        toastType: 'success'
      };
    }
  },
  {
    id: 'potato_stamp_reception',
    peekLine: 'Ja dzisiaj melduję gości!',
    title: 'Gienio przejął okienko Recepcji',
    story:
      'Gienio założył okulary przeciwsłoneczne do góry nogami, wystrugał pieczątkę z ziemniaka i podbija nią karty meldunkowe zachwyconych dzieciaków.',
    optALabel: 'Kup mu kiść bananów premii (-50 zł, +0.12 oceny i +550 zł)',
    optBLabel: 'Zabierz pieczątkę ze śmiechem (+350 zł z napiwków)',
    applyA: (state) => {
      const reward = scaledGift(state, 550);
      state.money = Math.max(0, state.money - 50) + reward;
      state.stats.totalRevenue += reward;
      state.rating = Math.min(5.0, Number((state.rating + 0.12).toFixed(2)));
      return {
        toast: `Kierownik Gienio zachwycił gości: +0.12 oceny i +${formatMoney(reward - 50)} netto!`,
        toastType: 'success'
      };
    },
    applyB: (state) => {
      const tips = scaledGift(state, 350);
      state.money += tips;
      state.stats.totalRevenue += tips;
      return {
        toast: `Turyści nagrodzili występ Gienia w recepcji: +${formatMoney(tips)}!`,
        toastType: 'info'
      };
    }
  },
  {
    id: 'road_sign_chalk',
    peekLine: 'Poprawiłem nasz szyld przy drodze!',
    title: 'Nowa reklama przy szlabanie',
    story:
      'Gienio dopisał kolorową kredą na tablicy wjazdowej hasło: TU MIESZKA PRZYSTOJNY ORANGUTAN. Pod bramą od razu zatrzymały się ciekawskie ekipy z namiotami!',
    optALabel: 'Wpuść ciekawskich na łąkę (+2 ekipy i +600 zł)',
    optBLabel: 'Zrób pamiątkowe zdjęcia przy bramie (+0.14 oceny i +400 zł)',
    applyA: (state) => {
      const cash = scaledGift(state, 600);
      state.money += cash;
      state.todayFinance.free += cash;
      state.stats.totalRevenue += cash;
      let leftToPlace = 2;
      state.grid.forEach((t) => {
        if (leftToPlace > 0 && t.building?.type === 'free_meadow' && !t.building.broken) {
          const cap = getFreeZoneCapacity(t.building.level);
          const room = Math.max(0, cap - (t.building.campers || 0));
          const add = Math.min(leftToPlace, room);
          t.building.campers = (t.building.campers || 0) + add;
          leftToPlace -= add;
        }
      });
      return {
        toast: `Reklama Gienia zadziałała: +${formatMoney(cash)} i nowi goście na łące!`,
        toastType: 'success'
      };
    },
    applyB: (state) => {
      const cash = scaledGift(state, 400);
      state.money += cash;
      state.stats.totalRevenue += cash;
      state.rating = Math.min(5.0, Number((state.rating + 0.14).toFixed(2)));
      return {
        toast: `Sesja zdjęciowa z Gieniem przy szlabanie: +0.14 oceny i +${formatMoney(cash)}!`,
        toastType: 'success'
      };
    }
  },
  {
    id: 'bush_disco',
    peekLine: 'Schowałem głośnik w żywopłocie!',
    title: 'Dyskoteka w krzakach',
    story:
      'Z żywopłotu między parcelami nagle popłynęły letnie przeboje, a Gienio wyskoczył w słomkowym kapeluszu i dyryguje patykiem przed przyczepami.',
    optALabel: 'Rozkręć wieczorną potańcówkę (+700 zł utargu)',
    optBLabel: 'Zamień w konkurs tańca dla rodzin (+0.12 oceny i +350 zł)',
    applyA: (state) => {
      const cash = scaledGift(state, 700);
      state.money += cash;
      state.todayFinance.bar += cash;
      state.stats.totalRevenue += cash;
      return {
        toast: `Potańcówka u DJ Gienia przyniosła +${formatMoney(cash)}!`,
        toastType: 'success'
      };
    },
    applyB: (state) => {
      const cash = scaledGift(state, 350);
      state.money += cash;
      state.stats.totalRevenue += cash;
      state.rating = Math.min(5.0, Number((state.rating + 0.12).toFixed(2)));
      return {
        toast: `Rodzinne wygłupy z Gieniem: +0.12 oceny i +${formatMoney(cash)}!`,
        toastType: 'success'
      };
    }
  }
];
