import { supabase } from '../config/database';
import { Contact } from '../types/contact';

export class ContactService {
  async findContactsByEmailOrPhone(email?: string, phoneNumber?: string): Promise<Contact[]> {
    let query = supabase
      .from('Contact')
      .select('*')
      .is('deletedAt', null);

    const filters = [];
    if (email) filters.push(supabase.from('Contact').select('*').eq('email', email).is('deletedAt', null));
    if (phoneNumber) filters.push(supabase.from('Contact').select('*').eq('phoneNumber', phoneNumber).is('deletedAt', null));

    if (filters.length === 0) return [];

    const results = await Promise.all(filters.map(f => f));
    const contacts: Contact[] = [];
    const seenIds = new Set<number>();

    for (const result of results) {
      if (result.data) {
        for (const contact of result.data) {
          if (!seenIds.has(contact.id)) {
            seenIds.add(contact.id);
            contacts.push(contact);
          }
        }
      }
    }

    return contacts;
  }

  async getAllLinkedContacts(contactIds: number[]): Promise<Contact[]> {
    if (contactIds.length === 0) return [];

    const { data, error } = await supabase
      .from('Contact')
      .select('*')
      .or(`id.in.(${contactIds.join(',')}),linkedId.in.(${contactIds.join(',')})`)
      .is('deletedAt', null);

    if (error) throw error;
    return data || [];
  }

  async createContact(
    email: string | null,
    phoneNumber: string | null,
    linkedId: number | null,
    linkPrecedence: 'primary' | 'secondary'
  ): Promise<Contact> {
    const { data, error } = await supabase
      .from('Contact')
      .insert({
        email,
        phoneNumber,
        linkedId,
        linkPrecedence,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateContactToPrimary(contactId: number, linkedId: number): Promise<void> {
    const { error } = await supabase
      .from('Contact')
      .update({
        linkedId,
        linkPrecedence: 'secondary',
        updatedAt: new Date().toISOString()
      })
      .eq('id', contactId);

    if (error) throw error;
  }

  async updateLinkedContacts(oldPrimaryId: number, newPrimaryId: number): Promise<void> {
    const { error } = await supabase
      .from('Contact')
      .update({
        linkedId: newPrimaryId,
        updatedAt: new Date().toISOString()
      })
      .eq('linkedId', oldPrimaryId);

    if (error) throw error;
  }

  getPrimaryContact(contacts: Contact[]): Contact | null {
    const primaries = contacts.filter(c => c.linkPrecedence === 'primary');
    if (primaries.length === 0) return null;
    
    return primaries.reduce((oldest, current) => 
      new Date(current.createdAt) < new Date(oldest.createdAt) ? current : oldest
    );
  }

  findOldestPrimary(contacts: Contact[]): Contact | null {
    const primaries = contacts.filter(c => c.linkPrecedence === 'primary');
    if (primaries.length === 0) return null;
    
    return primaries.reduce((oldest, current) => 
      new Date(current.createdAt) < new Date(oldest.createdAt) ? current : oldest
    );
  }
}
