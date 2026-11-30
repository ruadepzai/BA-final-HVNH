export interface CartLineItem {
  costumeId: string;
  costumeCode: string;
  costumeName: string;
  size: string;
  quantity: number;
  unitPricePerDay: number;
  unitDeposit: number;
  isAccessory: boolean;
  thumbnailUrl?: string;
}
