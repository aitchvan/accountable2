"""The response to a search: each kind of record, with how many match and the first few."""

from pydantic import BaseModel


class OrganizationHit(BaseModel):
    id: int
    name: str


class ContactHit(BaseModel):
    id: int
    name: str
    organization_name: str | None


class DealHit(BaseModel):
    id: int
    name: str
    organization_name: str | None


class Group[Hit](BaseModel):
    total: int
    items: list[Hit]


class SearchOut(BaseModel):
    organizations: Group[OrganizationHit]
    contacts: Group[ContactHit]
    deals: Group[DealHit]
