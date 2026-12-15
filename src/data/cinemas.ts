export interface Cinema {
  id: string
  cityId: string
  name: string
  chain: string
  place: string
  city: string
  address: string
  url?: string
  phone?: string
  rooms?: number
  lat?: number
  lng?: number
  bomboniere?: boolean
}

export const CINEMAS: Cinema[] = [
  {
    id: '135',
    cityId: '14',
    name: 'Cinemark Iguatemi',
    chain: 'Cinemark',
    place: 'Shopping Iguatemi',
    city: 'Campinas',
    address: 'Av. Iguatemi, 777 · Vila Brandina, Campinas',
    url: 'https://www.ingresso.com/cinema/cinemark-shopping-iguatemi-campinas?city=campinas&partnership=home',
  },
  {
    id: '136',
    cityId: '14',
    name: 'Kinoplex Dom Pedro',
    chain: 'Kinoplex',
    place: 'Parque D. Pedro Shopping',
    city: 'Campinas',
    address: 'Av. Guilherme Campos, 500 · Jardim Santa Genebra, Campinas',
    url: 'https://www.ingresso.com/cinema/kinoplex-dom-pedro?city=campinas&partnership=home',
  },
  {
    id: '1001',
    cityId: '195',
    name: 'Cinesystem Hortolândia',
    chain: 'Cinesystem',
    place: 'Shopping Hortolândia',
    city: 'Hortolândia',
    address: 'Rua José Camilo de Camargo, 05 · Centro, Hortolândia',
    url: 'https://www.ingresso.com/cinema/cinesystem-hortolandia?city=hortolandia&partnership=home',
  },
  {
    id: '1061',
    cityId: '14',
    name: 'Cine Araújo Bandeiras',
    chain: 'Cine Araújo',
    place: 'Shopping Parque das Bandeiras',
    city: 'Campinas',
    address: 'Av. John Boyd Dunlop, 3900 · Campo Grande, Campinas',
    url: 'https://www.ingresso.com/cinema/cine-araujo-multiplex-parque-das-bandeiras?city=campinas&partnership=home',
  },
  {
    id: '1057',
    cityId: '14',
    name: 'Cinépolis Campinas Shopping',
    chain: 'Cinépolis',
    place: 'Campinas Shopping',
    city: 'Campinas',
    address: 'Rua Jacy Teixeira de Camargo, 940 · Jardim do Lago, Campinas',
    url: 'https://www.ingresso.com/cinema/cinepolis-campinas-shopping?city=campinas&partnership=home',
  },
]
