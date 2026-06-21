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
  photo?: string | string[];
  price: string;
  latitude?: number | string;
  longitude?: number | string;
}

interface PropertyOutput {
  id_Property: number | string;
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

export const PropiedadDTOs = (
  propiedades: PropertyInput[]
): PropertyOutput[] => {
  return propiedades.map((propiedad) => ({
    id_Property: propiedad.id_Property ?? propiedad.id ?? 0,
    title: propiedad.title,
    description: propiedad.description,
    details: propiedad.details,
    dimension: propiedad.dimension,
    services: propiedad.services,
    amenities: propiedad.amenities,
    address_Description: propiedad.address_Description,
    realtorFullName: propiedad.realtorFullName,
    realtorPhone: propiedad.realtorPhone,
    photo: Array.isArray(propiedad.photos)
      ? propiedad.photos[0]
      : Array.isArray(propiedad.photo)
        ? propiedad.photo[0]
        : propiedad.photo ?? null,
    price: propiedad.price,
    latitude: propiedad.latitude ? Number(propiedad.latitude) : 0,
    longitude: propiedad.longitude ? Number(propiedad.longitude) : 0,
  }));
};
