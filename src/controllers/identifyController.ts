import { IdentifyRequest, IdentifyResponse } from '../types/contact';
import { ContactService } from '../services/contactService';

const contactService = new ContactService();
type Request = any;
type Response = any;

export const identifyContact = async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber }: IdentifyRequest = req.body;

    if (!email && !phoneNumber) {
      return res.status(400).json({ error: 'Email or phone number is required' });
    }

    const matchingContacts = await contactService.findContactsByEmailOrPhone(email, phoneNumber);

    if (matchingContacts.length === 0) {
      const newContact = await contactService.createContact(
        email || null,
        phoneNumber || null,
        null,
        'primary'
      );

      return res.json({
        contact: {
          primaryContactId: newContact.id,
          emails: newContact.email ? [newContact.email] : [],
          phoneNumbers: newContact.phoneNumber ? [newContact.phoneNumber] : [],
          secondaryContactIds: []
        }
      });
    }

    const primaryIds = matchingContacts
      .filter(c => c.linkPrecedence === 'primary')
      .map(c => c.id);
    const secondaryIds = matchingContacts
      .filter(c => c.linkPrecedence === 'secondary')
      .map(c => c.linkedId)
      .filter((id): id is number => id !== null);

    const allRelatedIds = Array.from(new Set([...primaryIds, ...secondaryIds]));
    const allContacts = await contactService.getAllLinkedContacts(allRelatedIds);

    let primaryContact = contactService.findOldestPrimary(allContacts);

    if (!primaryContact) {
      return res.status(500).json({ error: 'No primary contact found' });
    }

    const multiplePrimaries = allContacts.filter(c => c.linkPrecedence === 'primary');
    if (multiplePrimaries.length > 1) {
      const oldestPrimary = contactService.findOldestPrimary(multiplePrimaries);
      
      if (oldestPrimary) {
        for (const contact of multiplePrimaries) {
          if (contact.id !== oldestPrimary.id) {
            await contactService.updateContactToPrimary(contact.id, oldestPrimary.id);
            await contactService.updateLinkedContacts(contact.id, oldestPrimary.id);
          }
        }
        primaryContact = oldestPrimary;
      }
    }

    const allRelatedContacts = await contactService.getAllLinkedContacts([primaryContact.id]);

    const exactMatch = allRelatedContacts.find(
      c => c.email === email && c.phoneNumber === phoneNumber
    );

    const hasEmail = email && allRelatedContacts.some(c => c.email === email);
    const hasPhone = phoneNumber && allRelatedContacts.some(c => c.phoneNumber === phoneNumber);
    const isNewInfo = (email && !hasEmail) || (phoneNumber && !hasPhone);

    if (!exactMatch && isNewInfo) {
      await contactService.createContact(
        email || null,
        phoneNumber || null,
        primaryContact.id,
        'secondary'
      );
    }

    const finalContacts = await contactService.getAllLinkedContacts([primaryContact.id]);

    const emails = Array.from(
      new Set(
        finalContacts
          .map(c => c.email)
          .filter((e): e is string => e !== null)
      )
    );

    const phoneNumbers = Array.from(
      new Set(
        finalContacts
          .map(c => c.phoneNumber)
          .filter((p): p is string => p !== null)
      )
    );

    const primaryEmail = primaryContact.email;
    const primaryPhone = primaryContact.phoneNumber;

    const sortedEmails = [
      ...(primaryEmail ? [primaryEmail] : []),
      ...emails.filter(e => e !== primaryEmail)
    ];

    const sortedPhoneNumbers = [
      ...(primaryPhone ? [primaryPhone] : []),
      ...phoneNumbers.filter(p => p !== primaryPhone)
    ];

    const secondaryContactIds = finalContacts
      .filter(c => c.linkPrecedence === 'secondary')
      .map(c => c.id);

    const response: IdentifyResponse = {
      contact: {
        primaryContactId: primaryContact.id,
        emails: sortedEmails,
        phoneNumbers: sortedPhoneNumbers,
        secondaryContactIds
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Error in identifyContact:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
