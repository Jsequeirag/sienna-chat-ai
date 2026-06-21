interface PropertyInput {
  id_Property?: number | string;
  id?: number | string;
  title: string;
  description: string;
  details: string;
  dimension: string;
  services: string;
  amenities: string;
  address_Description: string;
  realtorFullName: string;
  realtorPhone: string;
  photos?: string[];
  price: string;
  latitude?: number | string;
  longitude?: number | string;
}

interface PropertyOutput {
  id: number | string;
  title: string;
  description: string;
  details: string;
  dimension: string;
  services: string;
  amenities: string;
  address_Description: string;
  realtorFullName: string;
  realtorPhone: string;
  photo: string | null;
  price: string;
  latitude: number;
  longitude: number;
}

export const ItemDTOs = (items: PropertyInput[]): PropertyOutput[] =>
  items.map((item) => ({
    id: item.id_Property ?? item.id ?? 0,
    title: item.title,
    description: item.description,
    details: item.details,
    dimension: item.dimension,
    services: item.services,
    amenities: item.amenities,
    address_Description: item.address_Description,
    realtorFullName: item.realtorFullName,
    realtorPhone: item.realtorPhone,
    photo: Array.isArray(item.photos) ? item.photos[0] : null,
    price: item.price,
    latitude: item.latitude ? Number(item.latitude) : 0,
    longitude: item.longitude ? Number(item.longitude) : 0,
  }));
