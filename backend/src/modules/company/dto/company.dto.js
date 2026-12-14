export class CreateCompanyDto {
    name;
    registration_number;
    address;
    phone;
    email;
    currency; // Default: LKR
    timezone; // Default: Asia/Colombo
}
export class UpdateCompanyDto {
    name;
    registration_number;
    address;
    phone;
    email;
    status;
    currency;
    timezone;
}
export class CreateMillDto {
    company_id;
    name;
    address;
    phone;
    gps_latitude;
    gps_longitude;
}
export class UpdateMillDto {
    name;
    address;
    phone;
    status;
    gps_latitude;
    gps_longitude;
}
export class CreateBranchDto {
    mill_id;
    name;
    address;
}
export class CreateWarehouseDto {
    branch_id;
    name;
    warehouse_type; // paddy, finished_goods, by_products, packaging, quarantine
    address;
    capacity_kg;
}
